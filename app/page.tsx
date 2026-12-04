'use client';

import { Suspense } from 'react';
import Image from 'next/image';
import aalto_logo from 'public/Aalto_University_logo.png';
import kth_logo from 'public/kth-logo.png';
import kth from 'public/images/home/kth.jpg';
import kickoff from 'public/images/home/kickoff.jpg';
import nokia from 'public/images/home/nokia.jpg';
import eitkickoff from 'public/images/home/eitkickoff.jpg';
import startup from 'public/images/home/startup.jpg';

import avatar from 'public/images/home/avatar.png';
import avatar_github from 'public/images/home/avatar_github.jpg';
import { PreloadResources } from 'app/preload';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faGithub,
  faLinkedin,
  faInstagram,
  faFacebook,
} from '@fortawesome/free-brands-svg-icons';
import { IconProp } from '@fortawesome/fontawesome-svg-core';
import { useSuspenseQuery } from '@apollo/experimental-nextjs-app-support/ssr';
import gql from 'graphql-tag';
import { RootGithubObject } from './interface/user';
import { GithubRepoCard } from './components/githubcard';
import Link from 'next/link';

function Badge(props) {
  return (
    <a
      {...props}
      target="_blank"
      className="inline-flex items-center rounded border border-neutral-200 bg-neutral-50 p-1 text-sm leading-4 text-neutral-900 no-underline dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100"
    />
  );
}

const socialMediaLinks = [
  {
    link: 'https://github.com/imminh123',
    type: 'github',
  },
  {
    link: 'https://www.linkedin.com/in/minh-nguyen-thac/',
    type: 'linkedin',
  },
  {
    link: 'https://www.instagram.com/call_me_minh/?hl=en',
    type: 'instagram',
  },
  {
    link: 'https://www.facebook.com/callmeminhisfine/',
    type: 'facebook',
  },
];

const iconMap = (type: string): IconProp => {
  switch (type) {
    case 'github':
      return faGithub;
    case 'linkedin':
      return faLinkedin;
    case 'facebook':
      return faFacebook;
    case 'instagram':
      return faInstagram;
    default:
      return faGithub;
  }
};

const BackgroundVideo = ({ videoUrl }) => {
  return (
    <div className="background-video mt-8">
      <video autoPlay playsInline loop muted>
        <source src={videoUrl} type="video/mp4" />
        Your browser does not support the video tag.
      </video>
    </div>
  );
};

function ArrowIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M2.07102 11.3494L0.963068 10.2415L9.2017 1.98864H2.83807L2.85227 0.454545H11.8438V9.46023H10.2955L10.3097 3.09659L2.07102 11.3494Z"
        fill="currentColor"
      />
    </svg>
  );
}

function ChannelLink({ img, link, name, description }) {
  return (
    <div className="group flex w-full">
      <a
        href={link}
        target="_blank"
        className="flex w-full items-center justify-between rounded border border-neutral-200 bg-neutral-50 px-3 py-4 dark:border-neutral-700 dark:bg-neutral-800"
      >
        <div className="flex items-center space-x-3">
          <div className="relative h-16">
            <Image
              alt={name}
              src={img}
              height={64}
              width={64}
              sizes="33vw"
              className="h-16 w-16 rounded-full border border-neutral-200 dark:border-neutral-700"
              priority
            />
          </div>
          <div className="flex flex-col">
            <p className="font-medium text-neutral-900 dark:text-neutral-100">
              {name}
            </p>
            <p className="font-medium text-neutral-900 dark:text-neutral-400">
              {description}
            </p>
          </div>
        </div>
        <div className="transform text-neutral-700 transition-transform duration-300 group-hover:-rotate-12 dark:text-neutral-300">
          <ArrowIcon />
        </div>
      </a>
    </div>
  );
}

function BlogLink({ slug, name }) {
  return (
    <div className="group">
      <a
        href={`https://cucmofinland.substack.com/p/${slug}`}
        target="_blank"
        className="flex w-full items-center justify-between rounded border border-neutral-200 bg-neutral-50 px-3 py-4 dark:border-neutral-700 dark:bg-neutral-800"
      >
        <div className="flex flex-col">
          <p className="font-medium text-neutral-900 dark:text-neutral-100">
            {name}
          </p>
          <Suspense fallback={<p className="h-6" />}>
            {/* <Views slug={slug} /> */}
          </Suspense>
        </div>
        <div className="transform text-neutral-700 transition-transform duration-300 group-hover:-rotate-12 dark:text-neutral-300">
          <ArrowIcon />
        </div>
      </a>
    </div>
  );
}

const query = gql`
  query {
    user(login: "imminh123") {
      pinnedItems(first: 6, types: REPOSITORY) {
        nodes {
          ... on Repository {
            name
            description
            forkCount
            stargazers {
              totalCount
            }
            url
            id
            diskUsage
            primaryLanguage {
              name
              color
            }
          }
        }
      }
    }
  }
`;

export default function Page() {
  // Don't fail the page (or the build) if GitHub is down or the token is bad;
  // the pinned repos section just renders empty.
  const { data } = useSuspenseQuery<RootGithubObject>(query, {
    errorPolicy: 'all',
  });

  return (
    <section className="max-w-2xl lg:mx-auto">
      <PreloadResources />
      <h1 className="mb-5 text-2xl font-medium tracking-tighter">
        moi, I'm minh 👋
        <p>🇻🇳 🇫🇮 🇸🇪</p>
      </h1>

      <div className="mb-6 rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-3 dark:border-neutral-800 dark:bg-neutral-900">
        <p className="text-xs text-neutral-400 dark:text-neutral-500 mb-1 flex items-center gap-1.5">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
          </span>
          Life update · March 2026
        </p>

        <ul className="text-sm text-neutral-600 dark:text-neutral-400 space-y-1 list-none">
          <li>
            → Heiiii I got married, it was magical, curious?{' '}
            <a
              className="underline-offset-2 underline"
              href="https://photos.app.goo.gl/SXa2HJQYswN6pg5fA"
              target="_blank"
              rel="noopener noreferrer"
            >
              {' '}
              Check it out here
            </a>
            .
          </li>
          <li>
            → Well,{' '}
            <a
              className="underline-offset-2 underline"
              href="https://photos.app.goo.gl/CVeSLqQob3q9YEZV6"
              target="_blank"
              rel="noopener noreferrer"
            >
              {' '}
              I broke my legs
            </a>
            . Looks like I won’t be back on the track for a while.
          </li>
          <li>
            → Man, this Gen AI madness made me seriously rethink my next steps. Should I just take a gap? Idk, I’ll figure it out, hope to return to this note with more clarity soon.
          </li>
        </ul>
      </div>

      <p className="prose prose-neutral dark:prose-invert">
        {`I'm a software engineer, a runner, an optimist, and a lifelong learner. Graduated from `}
        <span className="not-prose">
          <Badge href="https://www.aalto.fi/en">
            <Image
              alt="Aalto Logo"
              width={18}
              height={13}
              style={{ marginRight: 3 }}
              src={aalto_logo}
              priority
            />
            Aalto
          </Badge>
        </span>
        {` and `}
        <span className="not-prose">
          <Badge href="https://www.kth.se/en">
            <Image
              alt="KTH Logo"
              width={15}
              height={15}
              style={{ marginRight: 4 }}
              src={kth_logo}
              priority
            />
            KTH
          </Badge>
        </span>
        {` University`}, after 5 years in tech, I’m back on the startup grind
        (again).
      </p>

      <p className="prose prose-neutral dark:prose-invert mt-3">
        Here, you can know about my <Link href={'/work'}>work</Link>, what I'm
        currently working on, some
        <Link href="https://cucmofinland.substack.com">
          {' '}
          shower thoughts
        </Link>{' '}
        and <Link href={'/blog'}>what I've learnt</Link> along the software
        journey.
      </p>

      <BackgroundVideo videoUrl="https://d1xyk52624qxh5.cloudfront.net/short_intro_h264.mp4" />

      <div className="prose prose-neutral dark:prose-invert">
        <p>
          I don't plan to change the world any time soon, simply using the
          skills I have to solve meaningful, and sometimes beautiful problems.
          After all, software, to me, is just another tool to do it, and I
          always strive to deliver my work with aesthetic and efficiency.
        </p>
      </div>

      <div className="my-8 flex w-full flex-col space-x-0 space-y-4 sm:flex-row sm:space-x-4 sm:space-y-0">
        <ChannelLink
          img={avatar}
          name="@minhnguyen"
          description={'Resume'}
          link="https://d1xyk52624qxh5.cloudfront.net/Minh%20Nguyen%20Thac%20-%20Resume%20-%203103March.pdf"
        />
        <ChannelLink
          img={avatar_github}
          name="@imminh123"
          description={'Github'}
          link="https://github.com/imminh123"
        />
      </div>

      <div className="prose prose-neutral dark:prose-invert">
        <p>
          Recently, I've found running to be a great way to clear my mind. I
          think of it as meditation on feet. You can follow{' '}
          <Link href="/running">my running journey here</Link> where I share my
          progress, experiences, and the upcoming races I've signed up for,
          hopefully it can inspire you to start running too!
        </p>

        <p>
          I have a blog here, even though I've been super lazy putting out
          content. Mostly just me with my shower thoughts, nothing technical,
          just contemplating on life.
        </p>

        <p>
          You can also find my <Link href={'/blog'}>thoughts on tech here</Link>
          , where you'll find very biased opinions, how I'm learning and growing
          in my career, sharing knowledge along the way.
        </p>
      </div>
      <div className="my-8 flex w-full flex-col space-y-4">
        <BlogLink
          name="Your boring life is beautiful"
          slug="your-boring-life-is-beautiful"
        />
        <BlogLink
          name="Serious is not even enough"
          slug="serious-is-not-even-enough"
        />
        <BlogLink
          name="I got myself the biggest fan"
          slug="la-vi-em-o-bay-bi-a"
        />
      </div>

      <Suspense>
        <h2 className="text-2xl font-semibold mb-5">open source projects</h2>
        <section className="grid sm:grid-cols-2 gap-3">
          {data?.user?.pinnedItems?.nodes &&
            data.user.pinnedItems.nodes.map((item, index) => (
              <GithubRepoCard key={index} repo={item} />
            ))}
        </section>
      </Suspense>

      <h2 className="mb-3 text-2xl font-medium tracking-tighter mt-8">
        my latest earworm 🎧
      </h2>

      <Suspense>
        <iframe
          style={{ borderRadius: 12 }}
          src="https://open.spotify.com/embed/track/67WTwafOMgegV6ABnBQxcE?utm_source=generator"
          width="100%"
          height="152"
          frameBorder="0"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          loading="lazy"
        ></iframe>
      </Suspense>

      <h2 className="mb-3 text-2xl font-medium tracking-tighter mt-8">
        i'm just one message away, let's connect 🤭
      </h2>
      <div className="flex">
        {socialMediaLinks.map((item, index) => (
          <a
            key={index}
            href={item.link}
            className="mr-5"
            target="_blank"
            rel="noopener noreferrer"
          >
            <FontAwesomeIcon size="xl" icon={iconMap(item.type)} />
          </a>
        ))}
      </div>

      <div className="my-8 columns-2 gap-4 sm:columns-3">
        <div className="relative mb-4 h-40">
          <Image
            alt="Me at the EIT Digital kickoff event in Cluj Napoca, Romania"
            src={kickoff}
            fill
            sizes="(max-width: 768px) 213px, 33vw"
            priority
            className="rounded-lg object-cover"
          />
        </div>
        <div className="relative mb-4 h-80 sm:mb-0">
          <Suspense>
            <video
              className="h-full w-full rounded-lg object-cover sm:object-center"
              autoPlay
              playsInline
              loop
              muted
            >
              <source
                src={
                  'https://d1xyk52624qxh5.cloudfront.net/junction_sdg_min.mp4'
                }
                type="video/mp4"
              />
              Your browser does not support the video tag.
            </video>
          </Suspense>
        </div>
        <div className="relative h-40 sm:mb-4 sm:h-80">
          <Image
            alt="Me standing on stage at the EIT Digital kickoff event in Cluj Napoca, Romania"
            src={eitkickoff}
            fill
            sizes="(max-width: 768px) 213px, 33vw"
            priority
            className="rounded-lg object-cover object-top sm:object-center"
          />
        </div>
        <div className="relative mb-4 h-40 sm:mb-0">
          <Image
            alt="Me at the Nokia HQ in Espoo, Finland"
            src={nokia}
            fill
            sizes="(max-width: 768px) 213px, 33vw"
            priority
            className="rounded-lg object-cover"
          />
        </div>
        <div className="relative mb-4 h-40">
          <Image
            alt="Me and my team at the booth showcasing our startup on tool rental service for apartment building"
            src={startup}
            fill
            sizes="(max-width: 768px) 213px, 33vw"
            priority
            className="rounded-lg object-cover"
          />
        </div>
        <div className="relative h-80">
          <Image
            alt="Me at KTH University, Stockholm, Sweden"
            src={kth}
            fill
            sizes="(min-width: 768px) 213px, 33vw"
            priority
            className="rounded-lg object-cover"
          />
        </div>
      </div>

      <ul className="font-sm mt-8 flex flex-col space-x-0 space-y-2 text-neutral-600 md:flex-row md:space-x-4 md:space-y-0 dark:text-neutral-300">
        <li>
          <a
            className="flex items-center transition-all hover:text-neutral-800 dark:hover:text-neutral-100"
            rel="noopener noreferrer"
            target="_blank"
            href="https://www.linkedin.com/in/minh-nguyen-thac"
          >
            <ArrowIcon />
            <p className="ml-2 h-7">follow me</p>
          </a>
        </li>
        <li>
          <a
            className="flex items-center transition-all hover:text-neutral-800 dark:hover:text-neutral-100"
            rel="noopener noreferrer"
            target="_blank"
            href="https://cucmofinland.substack.com"
          >
            <ArrowIcon />
            <p className="ml-2 h-7">get email updates</p>
          </a>
        </li>
      </ul>
    </section>
  );
}
